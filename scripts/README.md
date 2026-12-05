# Herramientas de desarrollo (`scripts/`)

Se ejecutan con Node 24 (borrado de tipos nativo): `node scripts/…/x.ts`. Sólo usan `sharp` (E/S de imagen) y `playwright` (como librería). Toda la lógica de píxel vive en `scripts/assets/lib/` y se prueba en `tests/unit/tools/`.

| Herramienta | Qué hace | Ejemplo |
|---|---|---|
| `assets:pixelize` | Imagen fuente + JSON de recortes → PNG finales a rejilla y paleta (cuantizar y votar, alfa binario, limpieza, contorno opcional). | `npm run assets:pixelize -- assets/source/kit.json --out assets/source/out` |
| `assets:pack` | Carpeta de PNG → atlas determinista `assets/atlas/<nombre>.png` + `.json` (TexturePacker hash). | `npm run assets:pack -- assets/source/out kit-piso1 --anclas anclas.json` |
| `assets:check` | Verifica manifiesto ↔ archivos, celdas, paleta, alfa y atlas. Sale ≠ 0 si falla; sin manifiesto, sólo avisa. `--prod` rechaza `placeholder: true`. | `npm run assets:check -- --json artifacts/ronda-1/assets.json` |
| `assets:metrics` | Métricas de una captura PNG (paleta, colores únicos, oscuridad, luminancia, histograma, distancia a referencia, rejilla ×k). | `npm run assets:metrics -- captura.png --ref lamina.png --ref-rect 0,0,640,360 --k 4` |
| `scripts/assets/contact-sheet.ts` | N PNG → rejilla etiquetada. | `node scripts/assets/contact-sheet.ts a.png b.png --out hoja.png --cols 4` |
| `video:frames` | Frames PNG de un clip con `ffmpeg` (cadencia y recorte). | `npm run video:frames -- clip.mp4 --out tmp/f --fps 12 --crop 100,40,200,300` |
| `video:medir` | Mide ciclo de un personaje sobre fondo liso: caja, centroide, periodo, balanceo, zancada, fase de contacto. JSON para `content/balance/animacion-*.json`. | `npm run video:medir -- tmp/f --fps 12 --json tmp/ciclo.json` |
| `capture` | Evidencia con Playwright contra `window.__capture`: fotos, hojas, rendimiento, parpadeo, legibilidad → `artifacts/ronda-N/` + `metricas.json`. Sin `--url` arranca `vite preview` sobre `dist/` (ejecuta antes `npm run build`). | `npm run capture -- --ronda 1 --perfil gpu` |

Prueba de `capture` sin el juego, con la página falsa: `npm run capture -- --url file://$PWD/scripts/capture/fixtures/page.html --ronda 0 --out /tmp/art --perf-dur 2 --perf-warm 1 --parpadeo-s 10`.

## Formato del JSON de recortes (`assets:pixelize`)

```json
{ "fuente": "lamina.png",
  "salidas": [{ "id": "daniel_reposo", "rect": [10, 20, 128, 192], "celda": [32, 48],
                "ancla": [16, 44], "fondo": { "tolerancia": 24 }, "contorno": true, "k": 4, "limpiar": 1 }] }
```

`fondo: false` desactiva la eliminación de fondo; `contorno` admite un hex (por defecto `N0`); `k` fuerza el tamaño de píxel de la fuente (sólo informativo: la reducción usa el rectángulo y la celda).

## Contrato asumido de `window.__capture`

`ready` (bool o Promesa), `info()` (admite `dt`), `load(esc)`, `set(ajustes)`, `input(cmds)`, `step(n)`, `luma()` (número, o `{global, bloques}`), `pixels(capa)` (capas `final`, `scene`, `albedo`, `light` y, opcional, `base` —capa de bases, con la que `legibilidad` mide la silueta de Daniel—; cadena PNG/data URL, o `{width,height,data}` con `data` typed array, ArrayBuffer, array o base64 RGBA), `describe()` (`player|jugador`, `interactable|interactuable`, `exit|salida`, `tile`, opcional `muros|walls`; rectángulos `{x,y,w,h}` o `[x,y,w,h]`, en píxeles del búfer interno; desde la ronda 2 también `marca` —anillos, corchetes y caja de la marca de selección— y `senalSalida` —marco, panel y pictograma—, informativos), `startPerf()`/`stopPerf()` (array de ms, o `{frameTimes|frames|ms|dt}`). Si falta un método, el modo anota «no disponible» en `metricas.json › noDisponible` y sigue.
